import { useState, useEffect } from 'react';
import { Box, Typography, Paper, Grid, Button, Collapse } from '@mui/material';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { Add as AddIcon, Remove as RemoveIcon } from '@mui/icons-material';
import JobPostingForm from '../../components/recruiter/JobPostingForm';
import { mockService } from '../../services/mockData';

const RecruiterDashboard = () => {
  const [columns, setColumns] = useState({
    pending: {
      id: 'pending',
      title: 'Pending Review',
      items: [],
    },
    shortlisted: {
      id: 'shortlisted',
      title: 'Shortlisted',
      items: [],
    },
    interview: {
      id: 'interview',
      title: 'Interview Stage',
      items: [],
    },
    selected: {
      id: 'selected',
      title: 'Selected',
      items: [],
    },
  });
  const [showJobForm, setShowJobForm] = useState(false);

  useEffect(() => {
    const loadCandidates = async () => {
      try {
        const candidates = await mockService.getCandidates();
        const newColumns = { ...columns };
        
        Object.keys(newColumns).forEach(key => {
          newColumns[key].items = [];
        });
        candidates.forEach(candidate => {
          if (newColumns[candidate.status]) {
            newColumns[candidate.status].items.push(candidate);
          } else {
            newColumns.pending.items.push(candidate);
          }
        });

        setColumns(newColumns);
      } catch (error) {
        console.error('Error loading candidates:', error);
      }
    };

    loadCandidates();
  }, []);

  const onDragEnd = async (result) => {
    if (!result.destination) return;

    const { source, destination } = result;

    if (source.droppableId !== destination.droppableId) {
      const sourceColumn = columns[source.droppableId];
      const destColumn = columns[destination.droppableId];
      const sourceItems = [...sourceColumn.items];
      const destItems = [...destColumn.items];
      const [removed] = sourceItems.splice(source.index, 1);
      destItems.splice(destination.index, 0, removed);

      // Update candidate status in mock service
      try {
        await mockService.updateCandidateStatus(removed.id, destination.droppableId);
        setColumns({
          ...columns,
          [source.droppableId]: {
            ...sourceColumn,
            items: sourceItems,
          },
          [destination.droppableId]: {
            ...destColumn,
            items: destItems,
          },
        });
      } catch (error) {
        console.error('Error updating candidate status:', error);
      }
    } else {
      const column = columns[source.droppableId];
      const copiedItems = [...column.items];
      const [removed] = copiedItems.splice(source.index, 1);
      copiedItems.splice(destination.index, 0, removed);
      setColumns({
        ...columns,
        [source.droppableId]: {
          ...column,
          items: copiedItems,
        },
      });
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Recruiter Dashboard</Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={showJobForm ? <RemoveIcon /> : <AddIcon />}
          onClick={() => setShowJobForm(!showJobForm)}
        >
          {showJobForm ? 'Hide Job Form' : 'Post New Job'}
        </Button>
      </Box>

      <Collapse in={showJobForm}>
        <JobPostingForm />
      </Collapse>

      <DragDropContext onDragEnd={onDragEnd}>
        <Grid container spacing={3}>
          {Object.entries(columns).map(([columnId, column]) => (
            <Grid item xs={12} sm={6} md={3} key={columnId}>
              <Paper
                sx={{
                  p: 2,
                  minHeight: 500,
                  backgroundColor: '#f5f5f5',
                }}
              >
                <Typography variant="h6" gutterBottom>
                  {column.title} ({column.items.length})
                </Typography>
                <Droppable droppableId={columnId}>
                  {(provided) => (
                    <Box
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      sx={{ minHeight: 400 }}
                    >
                      {column.items.map((candidate, index) => (
                        <Draggable
                          key={candidate.id}
                          draggableId={candidate.id}
                          index={index}
                        >
                          {(provided) => (
                            <Paper
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              sx={{ p: 2, mb: 2, backgroundColor: 'white' }}
                            >
                              <Typography variant="subtitle1">
                                {candidate.name}
                              </Typography>
                              <Typography variant="body2" color="textSecondary">
                                {candidate.score}% Match
                              </Typography>
                              <Typography variant="body2" color="textSecondary">
                                Skills: {candidate.skills.join(', ')}
                              </Typography>
                            </Paper>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </Box>
                  )}
                </Droppable>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </DragDropContext>
    </Box>
  );
};

export default RecruiterDashboard;